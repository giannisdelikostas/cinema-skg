// Το σήμα του Cinema SKG (ίδια σχήματα με το εικονίδιο της εφαρμογής): προβολέας με δέσμη φωτός.
export default function ProjectorBeam({ className }) {
  return (
    <svg aria-hidden="true" viewBox="108 62 334 176" className={className}>
      <polygon points="150,150 440,64 440,236" fill="#FACC15" opacity=".18" />
      <polygon points="150,150 440,108 440,192" fill="#FACC15" opacity=".32" />
      <circle cx="150" cy="150" r="40" fill="#FACC15" />
      <circle cx="150" cy="150" r="15" fill="#0B0D12" />
    </svg>
  );
}
