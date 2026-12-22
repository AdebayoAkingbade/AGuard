import { PLATFORM_SELECTOR_CONFIGS } from "./platform-selectors";
import { SelectorPlatformAdapter } from "./selector-platform-adapter";

export class GenericWebAdapter extends SelectorPlatformAdapter {
  constructor() {
    super("GENERIC_WEB", PLATFORM_SELECTOR_CONFIGS.GENERIC_WEB, () => true);
  }
}
