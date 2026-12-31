"use client";

import { useId, useState } from "react";
import { photoSrcSet, photoUrl } from "../../../lib/photos";

export type ServiceCard = {
  id: number; name: string; description: string; photo: string; isPlaceholder: boolean; enquiryLink: string;
};

function Card({ service, buttonText, eager }: { service: ServiceCard; buttonText: string; eager: boolean }) {
  const [open, setOpen] = useState(false);
  const panel = useId();
  return (
    <li className="overflow-hidden rounded-lg border border-ink/20">
      <h2>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panel}
          onClick={() => setOpen(!open)}
          className="block w-full text-left"
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- R2 already holds both sizes */}
          <img
            src={photoUrl(service.photo, 800)}
            srcSet={photoSrcSet(service.photo)}
            sizes="(min-width: 768px) 50vw, 100vw"
            alt=""
            loading={eager ? "eager" : "lazy"}
            className="aspect-[3/2] w-full object-cover"
          />
          <span className="flex min-h-14 items-center justify-between gap-3 px-4 py-3 text-xl font-semibold">
            <span>
              {service.name}
              {service.isPlaceholder && <span className="ml-2 text-base font-normal">(sample)</span>}
            </span>
            <span aria-hidden className={`text-2xl transition-transform duration-300 ${open ? "rotate-45" : ""}`}>+</span>
          </span>
        </button>
      </h2>
      <div
        id={panel}
        inert={!open}
        className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out motion-reduce:transition-opacity ${
          open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
        }`}
      >
        <div className="min-h-0 overflow-hidden">
          <p className="px-4 pb-4">{service.description}</p>
          <a
            href={service.enquiryLink}
            target="_blank"
            rel="noopener noreferrer"
            className="mx-4 mb-4 flex min-h-12 items-center justify-center rounded-lg bg-ink px-4 text-cream"
          >
            {buttonText}<span className="sr-only"> about {service.name}</span>
          </a>
        </div>
      </div>
    </li>
  );
}

export function ServiceCards({ services, buttonText }: { services: ServiceCard[]; buttonText: string }) {
  return (
    <ul className="grid items-start gap-6 md:grid-cols-2">
      {services.map((service, index) => (
        <Card key={service.id} service={service} buttonText={buttonText} eager={index === 0} />
      ))}
    </ul>
  );
}
