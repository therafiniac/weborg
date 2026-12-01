import {
  Check,
  Circle,
  Eye,
  EyeOff,
  Minus,
  Plus,
  RefreshCw,
} from "lucide-react";
import { useEffect, useState } from "react";

import { useStorageItem } from "@/core/storage/useStorageItem";
import type { WidgetProps } from "@/core/widgets/types";
import HiddenItems from "@/ui/HiddenItems";
import SegmentedControl from "@/ui/SegmentedControl";
import { PasswordPrompt } from "@/ui/PasswordFields";
import { useShowPassword } from "@/ui/TaskPasswordSettings";

import { visibleHabiticaViews, type HabiticaData } from ".";
import {
  fetchHabiticaTasks,
  habiticaAvailable,
  scoreHabiticaTask,
  type HabiticaAccount,
  type HabiticaKind,
  type HabiticaTask,
  type ScoreDirection,
} from "./api";
import { habiticaAccountItem, habiticaPasswordItem } from "./storage";
import "./Habitica.css";

const hiddenItemNames = {
  daily: ["daily", "dailies"],
  todo: ["to-do", "to-dos"],
  habit: ["habit", "habits"],
} as const;
const hiddenList = new Intl.ListFormat("en");

export default function Habitica({ data, setData }: WidgetProps<HabiticaData>) {
  const [account] = useStorageItem(habiticaAccountItem);
  if (account === undefined) return null;

  return (
    <section className="habitica" aria-label="Habitica tasks">
      {account && habiticaAvailable ? (
        <HabiticaTasks
          key={account.userId}
          account={account}
          data={data}
          setData={setData}
        />
      ) : (
        <>
          <h2>Habitica</h2>
          <p className="habitica__message">
            {habiticaAvailable
              ? "Connect Habitica in this widget's settings."
              : "Habitica is unavailable in this build."}
          </p>
        </>
      )}
    </section>
  );
}

function HabiticaTasks({
  account,
  data,
  setData,
}: {
  account: HabiticaAccount;
  data: HabiticaData;
  setData: (data: HabiticaData) => void;
}) {
  const [view, setView] = useState<HabiticaKind | null>(null);
  const [tasks, setTasks] = useState<HabiticaTask[] | null>(null);
  const [refresh, setRefresh] = useState(0);
  const [loading, setLoading] = useState(true);
  const [scoring, setScoring] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState<{
    text: string;
    habit?: ScoreDirection | "pending";
  } | null>(null);
  const [tabHidden, setTabHidden] = useState(true);
  const [askingPassword, setAskingPassword] = useState(false);
  const hidden = data.hideOnOpen ? tabHidden : data.hidden;
  const password = useShowPassword(data.showPassword, habiticaPasswordItem);
  const setHidden = (value: boolean) => {
    if (data.hideOnOpen) setTabHidden(value);
    else setData({ ...data, hidden: value });
  };
  const reveal = () => {
    setAskingPassword(false);
    setHidden(false);
  };
  const toggleHidden = () => {
    if (hidden) {
      if (password === undefined) return;
      if (password) setAskingPassword((open) => !open);
      else reveal();
      return;
    }
    setNotice(null);
    setHidden(true);
  };

  useEffect(() => {
    let active = true;
    fetchHabiticaTasks(account)
      .then((list) => {
        if (active) setTasks(list);
      })
      .catch((cause: unknown) => {
        if (active)
          setError(
            cause instanceof Error
              ? cause.message
              : "Could not load Habitica tasks.",
          );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [account, refresh]);

  useEffect(() => {
    if (!notice?.habit) return;
    const timer = window.setTimeout(() => setNotice(null), 4500);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const visibleViews = visibleHabiticaViews(data.hiddenViews);
  const selectedView =
    visibleViews.find((option) => option.value === view) ??
    visibleViews.find((option) => option.value === data.view) ??
    visibleViews[0]!;
  const currentView = selectedView.value;
  const availableTasks = tasks?.filter(
    (task) => task.kind !== "todo" || !task.completed,
  );
  const shown = availableTasks?.filter((task) => task.kind === currentView);
  const hiddenCounts =
    hidden && availableTasks
      ? visibleViews.map(({ value }) => ({
          count: availableTasks.filter((task) => task.kind === value).length,
          names: hiddenItemNames[value],
        }))
      : null;

  const score = async (task: HabiticaTask, direction: ScoreDirection) => {
    if (scoring || loading) return;
    setScoring(true);
    setError("");
    setNotice(null);
    try {
      const result = await scoreHabiticaTask(account, task.id, direction);
      if (result === "pending") {
        setNotice({
          text: "Habitica sent this item for approval.",
          habit: task.kind === "habit" ? "pending" : undefined,
        });
        return;
      }
      if (task.kind === "habit") {
        setNotice({
          text: `${direction === "up" ? "Positive" : "Negative"} score recorded for ${task.text}.`,
          habit: direction,
        });
      } else {
        setTasks(
          (list) =>
            list?.map((entry) =>
              entry.id === task.id
                ? { ...entry, completed: direction === "up" }
                : entry,
            ) ?? null,
        );
        setNotice({
          text:
            direction === "up"
              ? `Completed ${task.text}.`
              : `Reopened ${task.text}.`,
        });
      }
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Could not update Habitica.",
      );
    } finally {
      setScoring(false);
    }
  };

  return (
    <>
      <header className="habitica__header">
        <h2>Habitica</h2>
        <div className="habitica__actions">
          <button
            type="button"
            className="habitica__action"
            aria-label={
              hidden ? "Show Habitica content" : "Hide Habitica content"
            }
            title={hidden ? "Show Habitica content" : "Hide Habitica content"}
            onClick={toggleHidden}
          >
            {hidden ? (
              <Eye size={15} aria-hidden />
            ) : (
              <EyeOff size={15} aria-hidden />
            )}
          </button>
          <button
            type="button"
            className="habitica__action"
            aria-label="Refresh Habitica tasks"
            title="Refresh Habitica tasks"
            disabled={loading || scoring}
            onClick={() => {
              setError("");
              setNotice(null);
              setLoading(true);
              setRefresh((version) => version + 1);
            }}
          >
            <RefreshCw size={15} aria-hidden />
          </button>
        </div>
      </header>
      {hidden ? (
        askingPassword && password ? (
          <PasswordPrompt
            record={password}
            label={
              data.showPassword === "weborg"
                ? "Weborg password"
                : "Habitica password"
            }
            submitLabel="Show Habitica content"
            variant="glass"
            onSuccess={reveal}
            onCancel={() => setAskingPassword(false)}
          />
        ) : (
          <HiddenItems
            count={
              hiddenCounts?.reduce((total, { count }) => total + count, 0) ??
              null
            }
            message={
              hiddenCounts
                ? `${hiddenList.format(hiddenCounts.map(({ count, names }) => `${count} ${names[count === 1 ? 0 : 1]}`))} hidden.`
                : undefined
            }
            className="habitica__message habitica__privacy-message"
          />
        )
      ) : (
        <>
          <SegmentedControl
            label="Habitica task type"
            value={currentView}
            options={visibleViews}
            onChange={setView}
          />
          {error && (
            <p className="habitica__message habitica__error" role="alert">
              {error}
            </p>
          )}
          {loading && (
            <p className="habitica__message" role="status">
              Loading tasks…
            </p>
          )}
          {!loading && shown?.length === 0 && (
            <p className="habitica__message">
              No {selectedView.label.toLowerCase()} to show.
            </p>
          )}
          {shown && shown.length > 0 && (
            <ul className="habitica__list">
              {shown.slice(0, data.maxTasks).map((task) => (
                <li className="habitica__task" key={task.id}>
                  {task.kind !== "habit" && (
                    <button
                      type="button"
                      className="habitica__action"
                      aria-label={`${task.completed ? "Reopen" : "Complete"} ${task.text}`}
                      disabled={loading || scoring}
                      onClick={() =>
                        void score(task, task.completed ? "down" : "up")
                      }
                    >
                      {task.completed ? (
                        <Check size={17} aria-hidden />
                      ) : (
                        <Circle size={17} aria-hidden />
                      )}
                    </button>
                  )}
                  <span
                    className={
                      task.completed ? "habitica__task--done" : undefined
                    }
                  >
                    {task.text}
                  </span>
                  {task.kind === "habit" && (
                    <div className="habitica__actions">
                      {task.up && (
                        <button
                          type="button"
                          className="habitica__action"
                          aria-label={`Score ${task.text} up`}
                          disabled={loading || scoring}
                          onClick={() => void score(task, "up")}
                        >
                          <Plus size={16} aria-hidden />
                        </button>
                      )}
                      {task.down && (
                        <button
                          type="button"
                          className="habitica__action"
                          aria-label={`Score ${task.text} down`}
                          disabled={loading || scoring}
                          onClick={() => void score(task, "down")}
                        >
                          <Minus size={16} aria-hidden />
                        </button>
                      )}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
          {notice && (
            <p
              className={
                notice.habit && currentView === "habit"
                  ? `habitica__feedback habitica__feedback--${notice.habit}`
                  : "visually-hidden"
              }
              role="status"
            >
              {notice.habit === "up" && <Plus size={14} aria-hidden />}
              {notice.habit === "down" && <Minus size={14} aria-hidden />}
              {notice.text}
            </p>
          )}
        </>
      )}
    </>
  );
}
