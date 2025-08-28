function createElement(type, props, ...children) {
  return {
    type,
    props: {
      ...props,
      Children: children.map((child) =>
        typeof child === "object" ? child : createTextElement(child)
      ),
    },
  };
}

function createTextElement(text) {
  return {
    type: "TEXT_ELEMENT",
    props: {
      nodeValue: text,
      Children: [],
    },
  };
}

function createDom(fiber) {
  const dom =
    fiber.type === "TEXT_ELEMENT"
      ? document.createTextNode(fiber.props.nodeValue)
      : document.createElement(fiber.type);

  Object.keys(fiber.props)
    .filter((key) => key !== "Children")
    .forEach((name) => {
      dom[name] = fiber.props[name];
    });

  return dom;
}

const isEvent = (key) => key.startsWith("on");
const isProperty = (key) => key !== "children" && !isEvent(key);
const isNew = (prev, next) => (key) => prev[key] !== next[key];
const isGone = (prev, next) => (key) => !(key in next);

function updateDom(dom, prevProps, nextProps) {
  //古いイベントリスナーを削除する　or 変更されたイベントリスナーを削除する。
  Object.keys(prevProps)
    .filter(isEvent)
    .filter(isGone(prevProps, nextProps) || isNew(prevProps, nextProps))
    .forEach((name) => {
      const eventType = name.toLowerCase().substring(2);
      dom.removeEventListener(eventType, prevProps[name]);
    });

  //古いプロパティを削除する。
  Object.keys(prevProps).filter(isProperty).filter(isGone(prevProps, nextProps))
    .forEach;
  (name) => {
    dom[name] = "";
  };

  //新しいプロパティを設定する。
  Object.keys(nextProps)
    .filter(isProperty)
    .filter(isNew(prevProps, nextProps))
    .forEach((name) => {
      dom[name] = nextProps[name];
    });

  //新しいイベントリスナーを設定する。
  Object.keys(nextProps)
    .filter(isEvent)
    .filter(isNew(prevProps, nextProps))
    .forEach((name) => {
      const eventType = name.toLowerCase().substring(2);
      dom.addEventListener(eventType, nextProps(name));
    });
}

function commitRoot() {
  deletions.forEach(commitWork);
  commitWork(vipRoot.child);
  currentRoot = vipRoot;
  vipRoot = null;
}

function commitWork(fiber) {
  if (!fiber) {
    return;
  }
  const domParent = fiber.parent.dom;
  if (fiber.effectTag === "PLACEMENT" && fiber.dom != null) {
    domParent.appendChild(fiber.dom);
  } else if (fiber.effectTag === "UPDATE" && fiber.dom != null) {
    updateDom(fiber.dom, fiber.alternate.props, fiber.props);
  } else if (fiber.effectTag === "DELETION") {
    domParent.removeChild(fiber.dom);
  }

  commitWork(fiber.child);
  commitWork(fiber.sibling);
}

function render(element, container) {
  vipRoot = {
    dom: container,
    props: {
      Children: [element],
    },
    alternate: currentRoot,
  };
  deletions = [];
  nextUnitOfWork = vipRoot;
}

let nextUnitOfWork = null;
let vipRoot = null;
let currentRoot = null;
let deletions = null;

function workLoop(deadline) {
  let shouldYield = false;

  while (nextUnitOfWork && !shouldYield) {
    nextUnitOfWork = performUnitOfWork(nextUnitOfWork);
    shouldYield = deadline.timeRemaining() < 1;
  }

  requestIdleCallback(workLoop);

  if (!nextUnitOfWork && vipRoot) {
    commitRoot();
  }
}

function performUnitOfWork(fiber) {
  // 1.DOMを生成する。
  if (!fiber.dom) {
    fiber.dom = createDom(fiber);
  }

  // 2.Fiberノードを作成する。
  const elements = fiber.props.Children;
  reconcileChildren(fiber, elements);

  // 3.次の作業単位を返す。
  if (fiber.child) {
    return fiber.child;
  }
  let nextFiber = fiber;
  while (nextFiber) {
    if (nextFiber.sibling) {
      return nextFiber.sibling;
    }
    nextFiber = nextFiber.parent;
  }
}

function reconcileChildren(vipFiber, elements) {
  let index = 0;
  let prevSibling = null;
  let oldFiber = vipFiber.alternate && vipFiber.alternate.child;

  while (index < elements.length) {
    const element = elements[index];
    let newFiber = null;

    const sameType = oldFiber && element && element.type === oldFiber;

    if (sameType) {
      newFiber = {
        type: oldFiber.type,
        props: element.props,
        dom: oldFiber.dom,
        parent: vipFiber,
        alternate: oldFiber,
        effectTag: "UPDATE",
      };
    }

    if (element && !sameType) {
      newFiber = {
        type: element.type,
        props: element.props,
        dom: null,
        parent: vipFiber,
        alternate: null,
        effectTag: "PLACEMENT",
      };
    }

    if (oldFiber && !sameType) {
      (oldFiber.effectTag = "DELETION"), deletions.push(oldFiber);
    }

    if (index === 0) {
      vipFiber.child = newFiber;
    } else {
      prevSibling.sibling = newFiber;
    }

    prevSibling = newFiber;
    index++;
  }
}

requestIdleCallback(workLoop);

const MyReact = {
  createElement,
  render,
};

export default MyReact;
