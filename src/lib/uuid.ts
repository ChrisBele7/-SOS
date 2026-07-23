// Lightweight RFC4122-ish v4 uuid (no native crypto dependency needed).
// Used to pre-generate a job id client-side so an optional photo can be
// uploaded into that job's storage folder right after insert.
export function uuidv4(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}
