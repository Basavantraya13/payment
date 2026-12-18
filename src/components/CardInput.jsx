import React from "react";

export default function CardInput({ label, name, value, onChange, onBlur, error, placeholder, inputMode, maxLength, type = "text", hint }) {
  const errorId = `${name}-error`;
  return <div className="field">
    <label htmlFor={name}>{label}</label>
    <input id={name} name={name} value={value} type={type} placeholder={placeholder}
      inputMode={inputMode} maxLength={maxLength} onChange={onChange} onBlur={onBlur}
      aria-invalid={Boolean(error)} aria-describedby={error ? errorId : hint ? `${name}-hint` : undefined} />
    {error && <small className="error" id={errorId}>{error}</small>}
    {!error && hint && <small className="hint" id={`${name}-hint`}>{hint}</small>}
  </div>;
}