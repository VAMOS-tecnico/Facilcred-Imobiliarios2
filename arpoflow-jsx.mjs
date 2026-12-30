import { createContext, useContext, useSyncExternalStore } from "react";
import { Fragment, jsx as render, jsxs as renderMany } from "react/jsx-runtime";
import { jsxDEV as renderDev } from "react/jsx-dev-runtime";

export { Fragment };

const publicImages = new Set(__ARPOFLOW_PUBLIC_IMAGES__);

function imageProps(type, props) {
  if (type !== "img" || props?.srcSet != null || typeof props?.src !== "string") return props;
  const src = props.src;
  if (!/^\/(?!\/)/.test(src) || /[?#\\\s]|\/\.{1,2}\//.test(src)) return props;
  if (!/^\/assets\/[^/]+\.(?:png|jpe?g|webp)$/i.test(src) && !publicImages.has(src)) return props;
  const path = src.replaceAll(",", "%2C");
  const srcSet = [480, 960, 1600].map((width) => path + "?_af_width=" + width + " " + width + "w").join(", ");
  const width = String(props.width ?? "");
  if (props.sizes == null && /^[1-9]\d{0,4}$/.test(width)) {
    return { ...props, srcSet, sizes: "(max-width: " + width + "px) 100vw, " + width + "px" };
  }
  return { ...props, srcSet };
}

// O SSR não pode oferecer uma ação antes de o React instalar seu handler.
// Links e botões com ação nativa continuam funcionando sem JavaScript.
const InForm = createContext(false);
const subscribe = () => () => {};
const client = () => true;
const server = () => false;

function Button(props) {
  const inForm = useContext(InForm);
  const hydrated = useSyncExternalStore(subscribe, client, server);
  const nativeAction = (inForm || props.form != null) && String(props.type).toLowerCase() !== "button";
  const clickable = typeof props.onClick === "function" || typeof props.onClickCapture === "function";
  if (hydrated || nativeAction || props.disabled || props.popoverTarget != null ||
      props.commandFor != null || !clickable) {
    return render("button", props);
  }
  // Na recarga, o Firefox pode restaurar o botão habilitado antes da hidratação.
  return render("button", { ...props, autoComplete: props.autoComplete ?? "off", disabled: true, "data-af-hydrating": "" });
}

function withRuntime(renderer) {
  return (type, props, ...rest) => {
    if (type === "button") return renderer(Button, props, ...rest);
    if (type === "form" && props?.children != null) {
      const children = renderer(InForm, { value: true, children: props.children }, ...rest);
      return render(type, { ...props, children }, rest[0]);
    }
    return renderer(type, imageProps(type, props), ...rest);
  };
}

export const jsx = withRuntime(render);
export const jsxs = withRuntime(renderMany);
export const jsxDEV = withRuntime(renderDev);
