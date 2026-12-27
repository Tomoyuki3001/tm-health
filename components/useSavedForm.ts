"use client";

import { type FormEvent, startTransition, useActionState } from "react";

/**
 * Sends a form to a server action and keeps what was typed.
 * With <form action>, React resets the fields afterwards, even the ones it controls.
 */
export function useSavedForm(action: (previous: string, form: FormData) => Promise<string>) {
  const [message, send, pending] = useActionState(action, "");
  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    if (!pending) startTransition(() => send(form));
  };
  return { message, pending, onSubmit };
}
