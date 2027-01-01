import { notFound } from "next/navigation";

// Unknown addresses get the site's own "not here" page: with two root layouts there is no shared one.
export default function Missing() {
  notFound();
}
