/** The password rule of registration and reset, checked before the request (the server checks it again). */
export function passwordProblem(password: string, label = "La password"): string | undefined {
  if (password.length < 8) return `${label} deve essere di almeno 8 caratteri`;
  if (!/[a-zA-Z]/.test(password) || !/[0-9]/.test(password)) return "La password deve contenere almeno una lettera e un numero";
  return undefined;
}

/** The rule as the player reads it under the password field. */
export const PASSWORD_HELP = "Almeno 8 caratteri, con almeno una lettera e un numero.";
