// Light and dark themes. The colours themselves are CSS variables in style.css.
export function createTheme({ initial, onChange }) {
  const button = document.getElementById('theme-btn');
  let choice = initial === 'light' || initial === 'dark' ? initial : undefined;
  let name = choice ?? 'dark';
  let world = null;

  function apply() {
    document.documentElement.dataset.theme = name;
    button.setAttribute('aria-pressed', String(name === 'dark'));
    const style = getComputedStyle(document.documentElement);
    const color = (key) => style.getPropertyValue(key).trim();
    document.querySelector('meta[name="theme-color"]').content = color('--bg');
    // The canvas cannot read CSS variables, so hand it the values.
    if (world) world.colors = { star: color('--star'), line: color('--line'), ink: color('--text'), bg: color('--bg'), glow: color('--glow') };
  }

  button.addEventListener('click', () => {
    name = name === 'dark' ? 'light' : 'dark';
    choice = name;
    apply();
    onChange();
  });
  apply();

  return {
    get choice() { return choice; },
    attach(target) { world = target; apply(); },
  };
}
