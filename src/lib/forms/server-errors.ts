/** The part of a TanStack form these helpers need, whatever its values are. */
interface FormWithMeta<Name extends string> {
  setFieldMeta: (
    name: Name,
    update: <Meta extends { errorMap: object }>(meta: Meta) => Meta
  ) => void;
}

/** Puts a message of the server under a field; undefined takes it away. */
export function setServerError<Name extends string>(
  form: FormWithMeta<Name>,
  name: Name,
  message: string | undefined
): void {
  form.setFieldMeta(name, (meta) => ({
    ...meta,
    ...(message ? { isTouched: true } : {}),
    errorMap: { ...meta.errorMap, onSubmit: message ? { message } : undefined }
  }));
}
