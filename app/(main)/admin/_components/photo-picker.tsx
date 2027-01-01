"use client";

import { useRef, useState } from "react";
import { MAX_PHOTOS } from "../../../../site/lib/admin/contract";
import { client } from "../_lib/client";
import { PHOTO_TYPES, resizePhoto } from "../_lib/resize-photo";
import { AdminPhoto } from "./admin-photo";
import { Badge, Button, ErrorNote } from "./ui";
import { messageOf } from "./use-loaded";

type Props = {
  id: string;
  label: string;
  photos: string[];
  single: boolean;
  optional?: boolean; // the one photo can be taken away
  onChange: (update: (photos: string[]) => string[]) => void;
  onBusy: (busy: boolean) => void;
};

export function PhotoPicker({ id, label, photos, single, optional = false, onChange, onBusy }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<string | null>(null);
  const [problems, setProblems] = useState<string[]>([]);
  const room = single ? 1 : MAX_PHOTOS - photos.length;

  async function add(files: File[]) {
    const failed = files.length > room ? [`Only ${MAX_PHOTOS} photos fit, so the last ${files.length - room} were left out.`] : [];
    const chosen = files.slice(0, room);
    setProblems([]);
    onBusy(true);
    for (const [index, file] of chosen.entries()) {
      setProgress(chosen.length > 1 ? `Adding photo ${index + 1} of ${chosen.length}…` : "Adding photo…");
      try {
        const { small, large } = await resizePhoto(file);
        const photo = await client.uploadPhoto(small, large);
        onChange((current) => (single ? [photo] : [...current, photo]));
      } catch (error) {
        failed.push(`${file.name}: ${messageOf(error)}`);
      }
    }
    setProblems(failed);
    setProgress(null);
    onBusy(false);
  }

  function move(index: number, by: -1 | 1) {
    onChange((current) => {
      const next = [...current];
      [next[index], next[index + by]] = [next[index + by], next[index]];
      return next;
    });
  }

  return (
    <div className="grid gap-3">
      <ul className={single ? "" : "grid grid-cols-2 gap-3 sm:grid-cols-3"}>
        {photos.map((photo, index) => (
          <li key={photo} className="grid content-start gap-2">
            <AdminPhoto
              photo={photo}
              alt={single ? "Chosen photo" : `Photo ${index + 1}`}
              className={`cut w-full ${optional ? "object-contain!" : ""} ${single ? "aspect-video" : "aspect-square"}`}
            />
            {!single && (
              <div className="flex flex-wrap items-center gap-1">
                {index > 0 && (
                  <Button compact aria-label={`Move photo ${index + 1} earlier`} onClick={() => move(index, -1)}>
                    ←
                  </Button>
                )}
                {index < photos.length - 1 && (
                  <Button compact aria-label={`Move photo ${index + 1} later`} onClick={() => move(index, 1)}>
                    →
                  </Button>
                )}
                <Button
                  compact
                  aria-label={`Remove photo ${index + 1}`}
                  onClick={() => onChange((current) => current.filter((other) => other !== photo))}
                >
                  ✕
                </Button>
                {index === 0 && <Badge>Main</Badge>}
              </div>
            )}
          </li>
        ))}
      </ul>
      <input
        ref={input}
        type="file"
        accept={PHOTO_TYPES.join(",")}
        multiple={!single}
        className="hidden"
        aria-label={`${label} file`}
        onChange={(event) => {
          const files = [...(event.target.files ?? [])];
          event.target.value = "";
          if (files.length > 0) void add(files);
        }}
      />
      {optional && photos.length > 0 && (
        <Button className="justify-self-start" onClick={() => onChange(() => [])}>
          Remove photo
        </Button>
      )}
      <Button id={id} className="justify-self-start" disabled={progress !== null || room <= 0} onClick={() => input.current!.click()}>
        {single ? (photos.length > 0 ? "Change photo" : "Add photo") : "Add photos"}
      </Button>
      <p role="status">{progress}</p>
      {problems.map((problem) => (
        <ErrorNote key={problem}>{problem}</ErrorNote>
      ))}
    </div>
  );
}
