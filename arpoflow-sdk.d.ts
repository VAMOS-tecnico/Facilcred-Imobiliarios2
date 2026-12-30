// O renderer disponibiliza o SDK no navegador quando há módulos gerenciados.
export {};
type Value = string | number | boolean | null;
type Fields = Record<string, Value | Value[]>;
type Retry = { idempotencyKey?: string };
type Visitor = { id: string; email: string };
type Session = { visitor: Visitor; expiresAt: string };
type Row = { id: string; revision: number; data: Fields; createdAt: string; updatedAt: string };
type Upload = { id: string; filename: string; mimeType: string; size: number };
type Slot = { id: string; name: string; starts_at: string; startsAt: string; capacity: number; remaining: number; bookedByMe: boolean; status: string };
type Booking = { id: string; slot_id: string; status: "confirmed" | "cancelled"; created_at: string };
type Capability = { kind: string; name: string; [key: string]: unknown };

interface BrowserSdk {
  config(): Promise<{
    config: { schemaVersion: number; environment: "production" | "preview"; capabilities: Capability[] };
    turnstile: { siteKey: string | null };
  }>;
  auth: {
    code(email: string): Promise<{ requested: true; expiresAt: string; testCode?: string }>;
    verify(email: string, code: string): Promise<Session>;
    session(): Promise<Session | { visitor: null; expiresAt?: never }>;
    logout(): Promise<{ revoked: true }>;
    googleAvailable(): Promise<boolean>;
    googleButton(): Promise<HTMLElement | null>;
    google(): Promise<void>;
    googleResult(): "success" | "proof_required" | "cancelled" | "error" | "linked" | null;
    linkGoogle(): Promise<void>;
    unlinkGoogle(): Promise<{ revoked: true }>;
  };
  data: {
    list(name: string, options?: { limit?: number; offset?: number }): Promise<{ records: Row[]; total: number }>;
    create(name: string, values: Fields, options?: Retry): Promise<{ record: Row }>;
    update(name: string, id: string, values: Fields, expectedRevision: number): Promise<{ record: Row }>;
    remove(name: string, id: string, expectedRevision: number): Promise<{ id: string; deleted: true }>;
  };
  forms: {
    submit(name: string, values: Fields, options?: Retry & { turnstileToken?: string }): Promise<{
      submitted: true; id: string; replayed: boolean; successMessage: string;
    }>;
  };
  files: {
    list(name: string): Promise<{ files: Upload[] }>;
    upload(name: string, file: File): Promise<{ file: Upload }>;
  };
  reservations: {
    slots(name: string): Promise<{ slots: Slot[] }>;
    book(name: string, slotId: string, options?: Retry): Promise<{ booking: Booking; replayed: boolean }>;
  };
  connectors: {
    availability(name: string, sku: string): Promise<{ available: boolean }>;
  };
}

// window combina Window e typeof globalThis. Respeite o tipo definido pelo próprio site.
type SdkFor<T> = "arpoflow" extends keyof T ? T["arpoflow"] : BrowserSdk;
declare global {
  var arpoflow: SdkFor<Window>;
}
