
import type {
  GenerationMode,
  GenerationSettings as SettingsType,
} from "../types/chat";

type GenerationSettingsProps = {
  mode: GenerationMode;
  settings: SettingsType;
  onChange: (settings: SettingsType) => void;
};

function GenerationSettings({
  mode,
  settings,
  onChange,
}: GenerationSettingsProps) {
  function updateSetting<K extends keyof SettingsType>(
    key: K,
    value: SettingsType[K]
  ) {
    onChange({
      ...settings,
      [key]: value,
    });
  }

  return (
    <section className="generation-settings">
      <div className="settings-heading">
        <div>
          <h3>Generation Settings</h3>
          <p>Customize your creative output</p>
        </div>
      </div>

      <div className="settings-grid">
        <div className="setting-group">
          <label>Aspect Ratio</label>

          <div className="setting-options">
            {(["1:1", "16:9", "9:16", "4:3"] as const).map(
              (ratio) => (
                <button
                  key={ratio}
                  type="button"
                  className={
                    settings.aspectRatio === ratio
                      ? "setting-option selected"
                      : "setting-option"
                  }
                  onClick={() =>
                    updateSetting("aspectRatio", ratio)
                  }
                >
                  {ratio}
                </button>
              )
            )}
          </div>
        </div>

        <div className="setting-group">
          <label htmlFor="generation-style">
            Visual Style
          </label>

          <select
            id="generation-style"
            value={settings.style}
            onChange={(event) =>
              updateSetting(
                "style",
                event.target.value as SettingsType["style"]
              )
            }
          >
            <option value="Realistic">Realistic</option>
            <option value="Cinematic">Cinematic</option>
            <option value="Anime">Anime</option>
            <option value="3D">3D</option>
            <option value="Digital Art">Digital Art</option>
          </select>
        </div>

        <div className="setting-group">
          <label>Quality</label>

          <div className="setting-options">
            {(["Standard", "High"] as const).map((quality) => (
              <button
                key={quality}
                type="button"
                className={
                  settings.quality === quality
                    ? "setting-option selected"
                    : "setting-option"
                }
                onClick={() =>
                  updateSetting("quality", quality)
                }
              >
                {quality}
              </button>
            ))}
          </div>
        </div>

        {mode === "video" && (
          <div className="setting-group">
            <label>Video Duration</label>

            <div className="setting-options">
              {(["5", "10"] as const).map((duration) => (
                <button
                  key={duration}
                  type="button"
                  className={
                    settings.duration === duration
                      ? "setting-option selected"
                      : "setting-option"
                  }
                  onClick={() =>
                    updateSetting("duration", duration)
                  }
                >
                  {duration} seconds
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

export default GenerationSettings;
