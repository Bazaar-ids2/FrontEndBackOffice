type DevTagProps = {
  label: string;
  title?: string;
  className?: string;
};

export const DevTag = ({ label, title = "Maquetado / sin endpoint", className = "" }: DevTagProps) => {
  return (
    <span
      title={title}
      className={`inline-flex items-center rounded-full border border-amber-300 bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-amber-900 ${className}`}
    >
      {label}
    </span>
  );
};
