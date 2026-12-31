"use client";

import { useState, type FormEvent } from "react";
import { checkContact, type ContactDetails, type FieldErrors } from "../../../lib/admin/contract";
import { AdminError } from "../_lib/admin-client";
import { client } from "../_lib/client";
import { parsePhone } from "../_lib/format";
import { describe, Field, INPUT_STYLE } from "./field";
import { Button, ErrorNote, LoadFailed, PageTitle } from "./ui";
import { messageOf, useLoaded } from "./use-loaded";

const PHONE_HINT = "A 10-digit Indian number gets 91 added in front. For other countries, start with the country code.";

const FIELDS: { name: keyof ContactDetails; label: string; hint?: string; type: "text" | "tel" | "url" | "long" }[] = [
  { name: "siteName", label: "Business name", type: "text" },
  { name: "whatsappNumber", label: "WhatsApp number", hint: `Every enquiry goes here. ${PHONE_HINT}`, type: "tel" },
  { name: "phone", label: "Phone number for calls", hint: PHONE_HINT, type: "tel" },
  { name: "address", label: "Address", type: "long" },
  { name: "mapUrl", label: "Map link", hint: "In Google Maps, open your shop, tap Share and copy the link.", type: "url" },
];

const loadContact = () => client.contact();

export function ContactScreen() {
  const { data, error, retry } = useLoaded(loadContact);
  return (
    <>
      <PageTitle title="Contact details" />
      {error ? <LoadFailed message={error} onRetry={retry} /> : data ? <ContactForm initial={data} /> : <p role="status">Loading…</p>}
    </>
  );
}

type Draft = Record<keyof ContactDetails, string>;
const draftOf = (contact: ContactDetails): Draft => ({
  siteName: contact.siteName,
  whatsappNumber: contact.whatsappNumber ?? "",
  phone: contact.phone ?? "",
  address: contact.address ?? "",
  mapUrl: contact.mapUrl ?? "",
});

function ContactForm({ initial }: { initial: ContactDetails }) {
  const [draft, setDraft] = useState(() => draftOf(initial));
  const [errors, setErrors] = useState<FieldErrors>({});
  const [problem, setProblem] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  function showErrors(found: FieldErrors) {
    setErrors(found);
    const first = FIELDS.find(({ name }) => name in found);
    if (first) document.getElementById(`contact-${first.name}`)?.focus();
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    const input: ContactDetails = {
      siteName: draft.siteName.trim(),
      whatsappNumber: parsePhone(draft.whatsappNumber),
      phone: parsePhone(draft.phone),
      address: draft.address.trim() || null,
      mapUrl: draft.mapUrl.trim() || null,
    };
    const found = checkContact(input);
    setProblem(null);
    setSaved(false);
    showErrors(found);
    if (Object.keys(found).length > 0) return;

    setSaving(true);
    try {
      setDraft(draftOf(await client.saveContact(input)));
      setSaved(true);
    } catch (failure) {
      setProblem(messageOf(failure));
      if (failure instanceof AdminError) showErrors(failure.fields);
    }
    setSaving(false);
  }

  return (
    <form onSubmit={save} noValidate className="grid max-w-xl gap-5">
      {FIELDS.map(({ name, label, hint, type }) => {
        const id = `contact-${name}`;
        const props = {
          ...describe(id, hint, errors[name]),
          className: INPUT_STYLE,
          value: draft[name],
          placeholder: name === "siteName" ? undefined : "Not set yet",
          onChange: (event: { target: { value: string } }) => {
            setSaved(false);
            setDraft({ ...draft, [name]: event.target.value });
          },
        };
        return (
          <Field key={name} id={id} label={label} hint={hint} error={errors[name]}>
            {type === "long" ? <textarea rows={4} {...props} /> : <input type={type} {...props} />}
          </Field>
        );
      })}
      {problem && <ErrorNote>{problem}</ErrorNote>}
      <Button type="submit" variant="primary" disabled={saving}>
        {saving ? "Saving…" : "Save"}
      </Button>
      <p role="status">{saved && "Contact details saved."}</p>
    </form>
  );
}
