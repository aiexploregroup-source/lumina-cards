export default function Logo({ className = '', imgClassName = '', glow = true, alt = 'Lumina Cards logo' }) {
  return (
    <span className={`relative inline-flex shrink-0 items-center justify-center ${className}`}>
      {glow && (
        <span
          aria-hidden="true"
          className="absolute inset-[-12%] rounded-[inherit] bg-violet-500/35 blur-xl"
        />
      )}
      <img
        src={`${import.meta.env.BASE_URL}logo.png`}
        alt={alt}
        draggable="false"
        className={`relative h-full w-full select-none object-contain ${imgClassName}`}
      />
    </span>
  )
}
