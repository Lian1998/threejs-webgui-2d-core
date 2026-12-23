const key = "2dmapv3-theme";
export const dark = (localStorage.getItem(key) ?? document.documentElement.dataset.theme) === "dark";
// mountMapApp 会读取 data-theme 初始化调色板.
document.documentElement.dataset.theme = dark ? "dark" : "light";

export function mountThemeSwitch(container: HTMLElement) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = dark ? "切换到浅色" : "切换到深色";
  button.style.cssText = `position:absolute;top:14px;left:14px;padding:8px 14px;border:1px solid #8995a855;border-radius:6px;cursor:pointer;box-shadow:0 2px 8px #0002;background:${dark ? "#222637" : "#fff"};color:${dark ? "#fff" : "#243249"}`;
  button.onclick = () => {
    localStorage.setItem(key, dark ? "light" : "dark");
    location.reload();
  };
  container.append(button);
  return () => button.remove();
}
