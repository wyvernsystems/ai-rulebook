import { readFile } from "node:fs/promises";

export const state = {
  configuration: new Map(),
  installedExtensions: new Set(),
  warnings: [],
  errors: [],
  informationMessages: [],
  outputChannels: [],
  treeViews: [],
  decorationProviders: [],
  statusBarItems: [],
  registeredCommands: new Map(),
  executedCommands: [],
  quickPickRequests: [],
  quickPickSelection: undefined,
  warningRequests: [],
  warningChoice: undefined,
  openedDocuments: [],
  shownDocuments: [],
  fileWatchers: [],
  workspaceFolderListeners: [],
};

export class EventEmitter {
  listeners = new Set();
  values = [];

  event = (listener) => {
    this.listeners.add(listener);
    return { dispose: () => this.listeners.delete(listener) };
  };

  fire(value) {
    this.values.push(value);
    for (const listener of this.listeners) {
      listener(value);
    }
  }

  dispose() {
    this.listeners.clear();
  }
}

export class ThemeColor {
  constructor(id) {
    this.id = id;
  }
}

export class ThemeIcon {
  constructor(id, color) {
    this.id = id;
    this.color = color;
  }
}

export class Uri {
  constructor({ scheme, path = "", fsPath = "" }) {
    this.scheme = scheme;
    this.path = path;
    this.fsPath = fsPath;
  }

  static from(parts) {
    return new Uri(parts);
  }

  static file(fsPath) {
    return new Uri({ scheme: "file", path: fsPath, fsPath });
  }
}

export class Position {
  constructor(line, character) {
    this.line = line;
    this.character = character;
  }
}

export class Range {
  constructor(startLine, startCharacter, endLine, endCharacter) {
    this.start = startLine instanceof Position ? startLine : new Position(startLine, startCharacter);
    this.end = startLine instanceof Position ? startCharacter : new Position(endLine, endCharacter);
  }
}

export class TreeItem {
  constructor(label, collapsibleState) {
    this.label = label;
    this.collapsibleState = collapsibleState;
  }
}

class OutputChannel {
  lines = [];
  clearCount = 0;

  constructor(name) {
    this.name = name;
  }

  clear() {
    this.clearCount += 1;
    this.lines = [];
  }

  appendLine(line) {
    this.lines.push(line);
  }

  dispose() {}
}

class TreeView {
  checkboxListeners = [];

  constructor(id, options) {
    this.id = id;
    this.options = options;
  }

  onDidChangeCheckboxState(listener) {
    this.checkboxListeners.push(listener);
    return { dispose() {} };
  }

  async emitCheckboxState(items) {
    for (const listener of this.checkboxListeners) {
      await listener({ items });
    }
  }

  dispose() {}
}

export const TreeItemCollapsibleState = {
  None: 0,
  Collapsed: 1,
  Expanded: 2,
};

export const TreeItemCheckboxState = {
  Unchecked: 0,
  Checked: 1,
};

class StatusBarItem {
  text = "";
  tooltip = "";
  command;
  name = "";

  show() {
    state.statusBarItems.push(this);
  }

  dispose() {}
}

export class RelativePattern {
  constructor(base, pattern) {
    this.base = base;
    this.pattern = pattern;
  }
}

export class FileSystemWatcher {
  constructor(globPattern) {
    this.globPattern = globPattern;
    this.disposed = false;
    this.created = new EventEmitter();
    this.changed = new EventEmitter();
    this.deleted = new EventEmitter();
    this.onDidCreate = this.created.event;
    this.onDidChange = this.changed.event;
    this.onDidDelete = this.deleted.event;
  }

  dispose() {
    this.disposed = true;
  }
}

export const StatusBarAlignment = {
  Left: 1,
  Right: 2,
};

export const env = {
  uriScheme: "vscode",
  appName: "Visual Studio Code",
};

export const workspace = {
  workspaceFolders: undefined,

  getConfiguration(section) {
    return {
      get(key, defaultValue) {
        const value = state.configuration.get(`${section}.${key}`);
        return value === undefined ? defaultValue : value;
      },

    };
  },

  createFileSystemWatcher(globPattern) {
    const watcher = new FileSystemWatcher(globPattern);
    state.fileWatchers.push(watcher);
    return watcher;
  },

  onDidChangeWorkspaceFolders(listener) {
    state.workspaceFolderListeners.push(listener);
    return { dispose: () => {} };
  },

  async openTextDocument(fsPath) {
    const text = await readFile(fsPath, "utf8");
    const document = {
      uri: Uri.file(fsPath),
      fileName: fsPath,
      getText: () => text,
      positionAt(offset) {
        const lines = text.slice(0, offset).split("\n");
        return new Position(lines.length - 1, lines.at(-1).length);
      },
    };
    state.openedDocuments.push(document);
    return document;
  },
};

export const extensions = {
  getExtension(id) {
    return state.installedExtensions.has(id) ? { id } : undefined;
  },
};

export const window = {
  createOutputChannel(name) {
    const channel = new OutputChannel(name);
    state.outputChannels.push(channel);
    return channel;
  },

  createTreeView(id, options) {
    const view = new TreeView(id, options);
    state.treeViews.push(view);
    return view;
  },

  registerFileDecorationProvider(provider) {
    state.decorationProviders.push(provider);
    return { dispose() {} };
  },

  createStatusBarItem(alignment, priority) {
    const item = new StatusBarItem();
    item.alignment = alignment;
    item.priority = priority;
    return item;
  },

  async showQuickPick(items, options) {
    state.quickPickRequests.push({ items, options });
    return state.quickPickSelection;
  },

  async showWarningMessage(message, ...rest) {
    state.warnings.push(message);
    state.warningRequests.push({
      message,
      modal: rest.some((arg) => arg && typeof arg === "object" && arg.modal === true),
      actions: rest.filter((arg) => typeof arg === "string"),
    });
    return state.warningChoice;
  },

  async showErrorMessage(message) {
    state.errors.push(message);
  },

  async showInformationMessage(message) {
    state.informationMessages.push(message);
  },

  async showTextDocument(document, options) {
    state.shownDocuments.push({ document, options });
  },
};

export const commands = {
  registerCommand(id, handler) {
    state.registeredCommands.set(id, handler);
    return { dispose: () => state.registeredCommands.delete(id) };
  },

  async executeCommand(id, ...args) {
    state.executedCommands.push([id, ...args]);
    const handler = state.registeredCommands.get(id);
    return handler?.(...args);
  },
};

export function resetVscodeMock() {
  state.configuration.clear();
  state.installedExtensions.clear();
  state.warnings = [];
  state.errors = [];
  state.informationMessages = [];
  state.outputChannels = [];
  state.treeViews = [];
  state.decorationProviders = [];
  state.statusBarItems = [];
  state.registeredCommands.clear();
  state.executedCommands = [];
  state.quickPickRequests = [];
  state.quickPickSelection = undefined;
  state.warningRequests = [];
  state.warningChoice = undefined;
  state.openedDocuments = [];
  state.shownDocuments = [];
  state.fileWatchers = [];
  state.workspaceFolderListeners = [];
  workspace.workspaceFolders = undefined;
  env.uriScheme = "vscode";
  env.appName = "Visual Studio Code";
}

export const vscode = {
  EventEmitter,
  FileSystemWatcher,
  Position,
  RelativePattern,
  Range,
  StatusBarAlignment,
  ThemeColor,
  ThemeIcon,
  TreeItem,
  TreeItemCheckboxState,
  TreeItemCollapsibleState,
  Uri,
  commands,
  env,
  extensions,
  window,
  workspace,
};
