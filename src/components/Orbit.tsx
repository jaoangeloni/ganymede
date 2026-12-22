export function Orbit({ size }: { size: number }) {
  return (
    <span aria-hidden className="orbit" style={{ width: size, height: size }}>
      <span className="orbit-planet" />
      <span className="orbit-path">
        <span className="orbit-moon" />
      </span>
    </span>
  );
}
