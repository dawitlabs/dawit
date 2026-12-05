"""Generates CSS linear() easing stops from a damped-spring solution.

linear() approximates an arbitrary curve with line segments, which lets a real
spring run as a plain CSS transition: no JavaScript, no animation library, and
it stays interruptible because it is still a transition.

Run: python3 -I tooling/motion/spring.py
"""

import math


def spring(zeta: float, omega: float, stops: int) -> list[float]:
    """Position over normalised time for a unit step response."""
    wd = omega * math.sqrt(max(1e-9, 1 - zeta * zeta))
    out = []
    for i in range(stops + 1):
        t = i / stops
        decay = math.exp(-zeta * omega * t)
        out.append(1 - decay * (math.cos(wd * t) + (zeta * omega / wd) * math.sin(wd * t)))
    return out


def to_linear(values: list[float], dp: int = 4) -> str:
    """Render as a CSS linear() function, trimming redundant precision."""
    body = ", ".join(f"{v:.{dp}f}".rstrip("0").rstrip(".") or "0" for v in values)
    return f"linear({body})"


CURVES = {
    # Subtle overshoot for a surface settling into place. Used where an element
    # arrives and should feel physical rather than mechanical.
    "spring-soft": (0.72, 9.0, 22),
    # Tighter and quicker: for small controls where a long settle would read as
    # sloppiness rather than quality.
    "spring-snappy": (0.82, 12.0, 20),
}

if __name__ == "__main__":
    for name, (zeta, omega, stops) in CURVES.items():
        vals = spring(zeta, omega, stops)
        overshoot = (max(vals) - 1) * 100
        settle = next((i / stops for i, v in enumerate(vals) if all(abs(x - 1) < 0.01 for x in vals[i:])), 1.0)
        print(f"/* {name}: zeta={zeta} omega={omega}, peak overshoot {overshoot:.1f}%, "
              f"settles by {settle*100:.0f}% of the duration */")
        print(f'  "{name}": "{to_linear(vals)}",')
        print()
