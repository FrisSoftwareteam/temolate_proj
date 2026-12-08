export type Role = "supervisor" | "cfo";

export type Seat = {
  id: Role;
  title: string;
  password: string;
  detail: string;
};

export const SEATS: Seat[] = [
  {
    id: "supervisor",
    title: "Software Supervisor",
    password: "Software@1234",
    detail: "Enters each software charge, month by month.",
  },
  {
    id: "cfo",
    title: "CFO",
    password: "CFO@1234",
    detail: "Works the statements, templates, and the software schedule.",
  },
];

const KEY = "pro-account.session.v1";

export function seatFor(role: Role): Seat {
  return SEATS.find((seat) => seat.id === role) ?? SEATS[0];
}

export function loadSession(): Role | null {
  try {
    const raw = localStorage.getItem(KEY);
    return raw === "supervisor" || raw === "cfo" ? raw : null;
  } catch {
    return null;
  }
}

export function saveSession(role: Role) {
  localStorage.setItem(KEY, role);
}

export function clearSession() {
  localStorage.removeItem(KEY);
}

export function passwordMatches(role: Role, password: string): boolean {
  return password.trim() === seatFor(role).password;
}
