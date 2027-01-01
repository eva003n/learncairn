const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

/** Check IDs from an address first: Postgres raises an error for a malformed one. */
export const isUuid = (value: string) => UUID.test(value);
