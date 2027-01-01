"use client";

import { useId, useState } from "react";
import { ChatButton } from "../../../components/chat-button";
import { PhotoFrame } from "../../../components/photo-frame";
import { Stagger } from "../../../components/stagger";

export type ServiceCard = {
  id: number; name: string; description: string; photo: string; isPlaceholder: boolean; enquiryLink: string;
};

function Card({ service, buttonText, first }: { service: ServiceCard; buttonText: string; first: boolean }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <li className="card col-span-full has-[h2_button:active]:scale-[0.985] motion-reduce:scale-none lg:col-span-6">
      <h2 className="text-heading">
        <button
          type="button" id={`${id}-name`} aria-expanded={open} aria-controls={`${id}-more`}
          onClick={() => setOpen(!open)} className="group block w-full cursor-pointer rounded-3xl text-left"
        >
          <span className="card-photo block cut [--cut:1.375rem] motion-safe:group-hover:[&_img]:scale-[1.04]">
            <PhotoFrame
              photo={service.photo} alt="" priority={first} sizes="(min-width: 64rem) 50vw, 100vw" className="aspect-[3/2]"
            />
          </span>
          <span className="flex items-center justify-between gap-4 px-2 pt-4 pb-1">
            <span>
              {service.name}
              {service.isPlaceholder && <span className="block font-sans text-body font-normal text-cocoa">Sample</span>}
            </span>
            <span
              aria-hidden
              className="flex size-12 shrink-0 items-center justify-center rounded-full glass text-clay transition-colors duration-200 group-aria-expanded:bg-clay group-aria-expanded:text-cream"
            >
              <svg
                viewBox="0 0 24 24" width="24" height="24" stroke="currentColor" strokeWidth="2.5"
                className="transition-transform duration-300 ease-out group-aria-expanded:rotate-45 motion-reduce:transition-none"
              >
                <path d="M12 4v16M4 12h16" />
              </svg>
            </span>
          </span>
        </button>
      </h2>
      <div
        id={`${id}-more`} role="group" aria-labelledby={`${id}-name`} inert={!open}
        className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out motion-reduce:transition-opacity ${
          open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
        }`}
      >
        <div className="-mb-5 min-h-0 overflow-hidden px-2">
          <p className="max-w-prose pt-3">{service.description}</p>
          {/* The space under the button keeps its shadow and focus ring from being cut off. */}
          <div className="pt-5 pb-7">
            <ChatButton href={service.enquiryLink} label={buttonText} className="w-full sm:w-auto" />
          </div>
        </div>
      </div>
    </li>
  );
}

export function ServiceCards({ services, buttonText }: { services: ServiceCard[]; buttonText: string }) {
  return (
    <Stagger as="ul" onLoad className="grid-12 items-start gap-y-6">
      {services.map((service, index) => (
        <Card key={service.id} service={service} buttonText={buttonText} first={index === 0} />
      ))}
    </Stagger>
  );
}
