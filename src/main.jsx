import MyReact from "./main.js";

const element = (
  <div>
    <h1 title="foo">hello</h1>
  </div>
);

const container = document.getElementById("root");
MyReact.render(element, container);
