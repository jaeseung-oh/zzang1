"""Extract only the approved desktop and mobile card fragments from Next export."""

import json
import re
from pathlib import Path


def fragment(html, tag, component):
    pattern = rf'<{tag}\b[^>]*class="home-premium-intro_{component}__[^"]+"[^>]*>.*?</{tag}>'
    matches = re.findall(pattern, html, re.DOTALL)
    if len(matches) != 1 or len(re.findall(r"<article\b", matches[0])) != 5:
        raise ValueError(f"Expected exactly one {component} fragment with five cards")
    return matches[0]


def main():
    html = Path("out/index.html").read_text()
    desktop = fragment(html, "section", "features")
    mobile = fragment(html, "details", "mobileFeatures")
    source = Path("app/components/home-premium-intro.module.css").read_text()
    classes = dict(re.findall(r"(home-premium-intro_(\w+)__[\w-]+)", desktop + mobile))
    names = {name: compiled for compiled, name in classes.items()}
    lines = source.splitlines()
    rules = []
    for line in lines:
        line = line.strip()
        if re.match(r"^\.(?:feature\w*|features|mobileFeatures|mobileFeatureCard)\b", line):
            rules.append(re.sub(r"\.(\w+)", lambda m: "." + names.get(m[1], m[1]), line))
    # Keep the source mobile-specific overrides inside their original breakpoint.
    mobile_start = next(i for i, line in enumerate(rules) if "display:none" in line and "_features__" in line)
    css = "\n".join(rules[:mobile_start]) + "\n@media (max-width:767px) {\n" + "\n".join(rules[mobile_start:]) + "\n}"
    output = {"desktop": desktop, "mobile": mobile, "css": css}
    Path("releases/home-cards/content.json").write_text(json.dumps(output, ensure_ascii=False) + "\n")


if __name__ == "__main__":
    main()
