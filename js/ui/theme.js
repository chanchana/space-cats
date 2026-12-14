// Light and dark themes. The colours themselves are CSS variables in style.css.
export function createTheme({ initial, onChange }) {
  const button = document.getElementById('theme-btn');
  let name = initial === 'dark' ? 'dark' : 'light';
  let world = null;

  function apply() {
    document.documentElement.dataset.theme = name;
    button.setAttribute('aria-pressed', String(name === 'dark'));
    const style = getComputedStyle(document.documentElement);
    const color = (key) => style.getPropertyValue(key).trim();
    document.querySelector('meta[name="theme-color"]').content = color('--bg');
    // The canvas cannot read CSS variables, so hand it the values.
    if (world) world.colors = { star: color('--star'), line: color('--line'), ink: color('--text'), bg: color('--bg') };
  }

  button.addEventListener('click', () => {
    name = name === 'dark' ? 'light' : 'dark';
    apply();
    onChange();
  });
  apply();

  return {
    get name() { return name; },
    attach(target) { world = target; apply(); },
  };
}
