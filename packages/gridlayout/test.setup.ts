import '../../tests/dom';
import { installUiSdkDomStubs } from '@publikit/ui/testing';

declare global {
  var __UI_SDK_STRICT__: boolean | undefined;
}

// Development warnings of the SDK fail a test.
globalThis.__UI_SDK_STRICT__ = true;
installUiSdkDomStubs();
