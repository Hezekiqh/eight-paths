import * as Haptics from 'expo-haptics';
import * as Linking from 'expo-linking';
import * as SplashScreen from 'expo-splash-screen';
import Storage from 'expo-sqlite/kv-store';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import { AppState, StyleSheet, View } from 'react-native';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';

import { GAME_HTML } from './game.generated';
import { askGuide, guideReady, type Ask } from './guide';
import { refreshLive, saveArt, showLive } from './lock-screen';
import type { Live } from './lock-screen/types';
import { useVoice } from './use-voice';

SplashScreen.preventAutoHideAsync();

const SAVE = 'save';

type FromGame =
  | { type: 'save'; save: string }
  | { type: 'live'; live: Live | null }
  | { type: 'art'; key: string; hero: string; face: string }
  | { type: 'tap'; kind: 'tap' | 'done' | 'slip' }
  | { type: 'mic'; on: boolean }
  | { type: 'ask'; id: number; body: Ask }
  | { type: 'unask'; id: number };

const buzz = {
  tap: () => Haptics.selectionAsync(),
  done: () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success),
  slip: () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning),
};

/** Hands the saved game to the page before it runs, and says whether the AI guide is set up. */
const withSave = () =>
  `window.DEEDS_GUIDE=${guideReady};window.DEEDS_SAVE=${JSON.stringify(Storage.getItemSync(SAVE))};true;`;

export default function App() {
  const web = useRef<WebView<object>>(null);
  const asking = useRef(new Map<number, AbortController>());
  // iOS can close the page to free memory; a new key opens it again from the last save
  const [page, setPage] = useState(() => ({ key: 0, before: withSave() }));

  const send = (m: object) =>
    web.current?.injectJavaScript(`window.fromApp?.(${JSON.stringify(m)});true;`);
  const listen = useVoice(send);

  useEffect(() => {
    refreshLive();
    const state = AppState.addEventListener('change', (s) => {
      if (s === 'active') refreshLive();
    });
    const link = Linking.addEventListener('url', () =>
      web.current?.injectJavaScript(`window.fromApp?.({type:'open'});true;`)
    );
    return () => {
      state.remove();
      link.remove();
    };
  }, []);

  const ask = async (id: number, body: Ask) => {
    const stop = new AbortController();
    asking.current.set(id, stop);
    const result = await askGuide(body, stop.signal);
    if (asking.current.delete(id)) send({ type: 'answer', id, ...result });
  };

  const onMessage = (e: WebViewMessageEvent) => {
    const m = JSON.parse(e.nativeEvent.data) as FromGame;
    if (m.type === 'save') Storage.setItemSync(SAVE, m.save);
    else if (m.type === 'art') saveArt(m.key, m.hero, m.face);
    else if (m.type === 'live') showLive(m.live);
    else if (m.type === 'tap') buzz[m.kind]().catch(() => {});
    else if (m.type === 'mic') listen(m.on);
    else if (m.type === 'ask') ask(m.id, m.body);
    else if (m.type === 'unask') {
      asking.current.get(m.id)?.abort();
      asking.current.delete(m.id);
    }
  };

  return (
    <View style={styles.fill}>
      <StatusBar style="light" />
      <WebView<object>
        key={page.key}
        ref={web}
        style={styles.fill}
        source={{ html: GAME_HTML }}
        originWhitelist={['about:*']}
        injectedJavaScriptBeforeContentLoaded={page.before}
        onMessage={onMessage}
        onLoadEnd={() => SplashScreen.hideAsync()}
        onContentProcessDidTerminate={() =>
          setPage((p) => ({ key: p.key + 1, before: withSave() }))
        }
        bounces={false}
        scrollEnabled={false}
        contentInsetAdjustmentBehavior="never"
        automaticallyAdjustContentInsets={false}
        hideKeyboardAccessoryView
        keyboardDisplayRequiresUserAction={false}
        dataDetectorTypes="none"
        allowsLinkPreview={false}
        textInteractionEnabled
        webviewDebuggingEnabled={__DEV__}
      />
    </View>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1, backgroundColor: '#1F1850' } });
