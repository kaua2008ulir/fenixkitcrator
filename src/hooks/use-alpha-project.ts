import { useState } from "react";
import {
  commit,
  current,
  redo as redoHistory,
  undo as undoHistory,
  type AlphaProject,
  type History,
} from "@/lib/alpha/project";

interface ProjectState {
  project: AlphaProject;
  history: History;
}

/** Project state with bounded history and a live mode for pointer/slider gestures. */
export function useAlphaProject(initial: AlphaProject) {
  const [state, setState] = useState<ProjectState>(() => ({
    project: initial,
    history: { stack: [JSON.stringify(initial)], index: 0 },
  }));

  const apply = (recipe: (project: AlphaProject) => AlphaProject) => {
    setState((previous) => {
      const project = recipe(previous.project);
      return { project, history: commit(previous.history, project) };
    });
  };

  /** Update the preview without adding a history item; call commitLive at gesture end. */
  const live = (recipe: (project: AlphaProject) => AlphaProject) => {
    setState((previous) => ({ ...previous, project: recipe(previous.project) }));
  };

  const commitLive = () => {
    setState((previous) => ({ ...previous, history: commit(previous.history, previous.project) }));
  };

  const undo = () => {
    setState((previous) => {
      const history = undoHistory(previous.history);
      return { history, project: current(history) };
    });
  };

  const redo = () => {
    setState((previous) => {
      const history = redoHistory(previous.history);
      return { history, project: current(history) };
    });
  };

  const replace = (project: AlphaProject) => {
    setState({ project, history: { stack: [JSON.stringify(project)], index: 0 } });
  };

  return {
    project: state.project,
    apply,
    live,
    commitLive,
    undo,
    redo,
    replace,
    canUndo: state.history.index > 0,
    canRedo: state.history.index < state.history.stack.length - 1,
  };
}
