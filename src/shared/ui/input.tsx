"use client"

import * as React from "react"
import { TextInput } from "@patternfly/react-core"

function Input({ className, type, onChange, ref, disabled, required, ...props }: React.ComponentProps<"input">) {
  const invalid = props["aria-invalid"] === true || props["aria-invalid"] === "true"
  return (
    <TextInput
      data-slot="input"
      {...(props as object)}
      ref={ref as React.Ref<HTMLInputElement>}
      type={type as React.ComponentProps<typeof TextInput>["type"]}
      onChange={onChange ? (e) => onChange(e as React.ChangeEvent<HTMLInputElement>) : undefined}
      isDisabled={disabled}
      isRequired={required}
      validated={invalid ? "error" : undefined}
      className={className}
    />
  )
}

export { Input }
