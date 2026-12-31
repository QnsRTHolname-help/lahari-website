import type { AdminInput, AdminRecords, AdminResource, AdminStats, ContactDetails, FieldErrors, SavedContent } from "../../../lib/admin/contract";
import type { PhotoWidth } from "../../../lib/photos";

export interface AdminClient {
  list<R extends AdminResource>(resource: R): Promise<AdminRecords[R][]>;
  create<R extends AdminResource>(resource: R, input: AdminInput<R>): Promise<AdminRecords[R]>;
  update<R extends AdminResource>(resource: R, id: number, input: Partial<AdminInput<R>>): Promise<AdminRecords[R]>;
  remove(resource: AdminResource, id: number): Promise<void>;
  reorder(resource: AdminResource, ids: number[]): Promise<void>;
  contact(): Promise<ContactDetails>;
  saveContact(input: ContactDetails): Promise<ContactDetails>;
  content(): Promise<SavedContent>;
  saveContent(changes: Record<string, string>): Promise<SavedContent>;
  stats(): Promise<AdminStats>;
  uploadPhoto(small: Blob, large: Blob): Promise<string>;
  photoSrc(photo: string, width: PhotoWidth): string;
}

// A failure with words fit to show the person, and the form fields it is about.
export class AdminError extends Error {
  constructor(message: string, readonly fields: FieldErrors = {}) {
    super(message);
  }
}
