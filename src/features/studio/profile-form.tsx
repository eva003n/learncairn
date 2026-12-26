"use client";

import { useState, type ComponentProps } from "react";
import { Button } from "@/components/button";
import { TextArea, TextField } from "@/components/field";
import { Notice } from "@/components/notice";
import { useFormAction } from "@/components/use-form-action";
import { saveProfile } from "./actions";

const counter = (length: number, max: number) => `${length.toLocaleString("en")} of ${max.toLocaleString("en")} characters`;

function CountedField({
  max, defaultValue, multiline, ...props
}: { label: string; name: string; max: number; defaultValue: string; multiline?: boolean; error?: string } & Pick<ComponentProps<"input">, "autoComplete">) {
  const [length, setLength] = useState(defaultValue.length);
  const shared = {
    ...props,
    defaultValue,
    hint: counter(length, max),
    onChange: (event: { target: { value: string } }) => setLength(event.target.value.length),
  };
  return multiline ? <TextArea rows={6} {...shared} /> : <TextField {...shared} />;
}

export function ProfileForm({ displayName, headline, bio }: { displayName: string; headline: string; bio: string }) {
  const { state, pending, notice, formProps } = useFormAction(saveProfile);
  const errors = state.fieldErrors ?? {};
  return (
    <>
      <Notice notice={notice} className="mb-6" />
      <form {...formProps} className="card flex flex-col gap-5">
        <CountedField label="Display name" name="displayName" max={80} defaultValue={displayName} error={errors.displayName} autoComplete="name" />
        <CountedField label="Headline" name="headline" max={120} defaultValue={headline} error={errors.headline} />
        <CountedField label="Bio" name="bio" max={2000} multiline defaultValue={bio} error={errors.bio} />
        <Button type="submit" variant="primary" pending={pending} pendingLabel="Saving…" className="self-start">Save profile</Button>
      </form>
    </>
  );
}
