import { Atom, FlaskConical, Dna, Microscope, Lightbulb, Binary, Cpu, Puzzle } from 'lucide-react';

const floatingIcons = [
  { Icon: Atom, size: 32, x: '8%', y: '15%', delay: 0 },
  { Icon: FlaskConical, size: 40, x: '85%', y: '12%', delay: 1.2 },
  { Icon: Dna, size: 36, x: '25%', y: '70%', delay: 2.4 },
  { Icon: Microscope, size: 34, x: '88%', y: '55%', delay: 0.6 },
  { Icon: Lightbulb, size: 38, x: '45%', y: '8%', delay: 1.8 },
  { Icon: Binary, size: 28, x: '78%', y: '78%', delay: 3 },
  { Icon: Cpu, size: 36, x: '18%', y: '82%', delay: 3.6 },
  { Icon: Puzzle, size: 30, x: '92%', y: '35%', delay: 0.9 },
  { Icon: Atom, size: 24, x: '55%', y: '45%', delay: 2.1 },
  { Icon: FlaskConical, size: 26, x: '70%', y: '88%', delay: 4.2 },
];

export function FloatingIconsBackground() {
  return (
    <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
      {floatingIcons.map((item, index) => (
        <item.Icon
          key={index}
          className="absolute text-primary/10 animate-float"
          style={{
            left: item.x,
            top: item.y,
            width: item.size,
            height: item.size,
            animationDelay: `${item.delay}s`,
          }}
        />
      ))}
    </div>
  );
}
