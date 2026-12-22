/** Rastros de estrelas em volta do polo celeste, como numa foto de longa exposição. */
export function RastrosDeEstrelas({ className = '' }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 800 800"
      preserveAspectRatio="xMidYMid slice"
      fill="none"
      className={className}
    >
      {Array.from({ length: 90 }, (_, i) => {
        const raio = 14 + i * 6.2;
        const angulo = i * 137.5; // ângulo áureo: espalha os arcos sem sorteio
        const arco = 34 + (i % 7) * 7;
        const destaque = i % 11 === 5;
        return (
          <circle
            key={i}
            cx="470"
            cy="430"
            r={raio}
            pathLength="360"
            strokeDasharray={`${arco} ${360 - arco}`}
            transform={`rotate(${angulo} 470 430)`}
            strokeWidth={destaque ? 2.6 : 1 + (i % 4) * 0.4}
            className={destaque ? 'stroke-lanterna' : 'stroke-white'}
            opacity={destaque ? 1 : 0.25 + (i % 5) * 0.13}
          />
        );
      })}
    </svg>
  );
}
