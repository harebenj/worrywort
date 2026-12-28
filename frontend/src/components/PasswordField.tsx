"use client";

import * as React from "react";
import IconButton from "@mui/material/IconButton";
import InputAdornment from "@mui/material/InputAdornment";
import TextField, { type TextFieldProps } from "@mui/material/TextField";
import VisibilityOffRoundedIcon from "@mui/icons-material/VisibilityOffRounded";
import VisibilityRoundedIcon from "@mui/icons-material/VisibilityRounded";

type PasswordFieldProps = Omit<TextFieldProps, "type">;

export default function PasswordField({
  slotProps,
  ...rest
}: PasswordFieldProps) {
  const [showPassword, setShowPassword] = React.useState(false);

  const customInputSlot =
    typeof slotProps?.input === "object" && slotProps.input !== null
      ? slotProps.input
      : undefined;

  return (
    <TextField
      {...rest}
      type={showPassword ? "text" : "password"}
      slotProps={{
        ...slotProps,
        input: {
          ...customInputSlot,
          endAdornment: (
            <InputAdornment position="end">
              <IconButton
                aria-label={showPassword ? "Hide password" : "Show password"}
                onClick={() => setShowPassword((prev) => !prev)}
                edge="end"
                size={rest.size === "small" ? "small" : "medium"}
              >
                {showPassword ? (
                  <VisibilityOffRoundedIcon fontSize={rest.size === "small" ? "small" : "medium"} />
                ) : (
                  <VisibilityRoundedIcon fontSize={rest.size === "small" ? "small" : "medium"} />
                )}
              </IconButton>
            </InputAdornment>
          ),
        },
      }}
    />
  );
}
