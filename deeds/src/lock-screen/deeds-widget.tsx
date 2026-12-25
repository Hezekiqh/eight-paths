import { HStack, Image, ProgressView, Text, VStack } from '@expo/ui/swift-ui';
import {
  containerBackground,
  font,
  foregroundStyle,
  frame,
  lineLimit,
  minimumScaleFactor,
  progressViewStyle,
  resizable,
  tint,
  widgetURL,
} from '@expo/ui/swift-ui/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';

import type { CardProps } from './types';

/** A widget people place themselves. Unlike the card, iOS never takes it down. */
const DeedsWidget = (props: Partial<CardProps>, environment: WidgetEnvironment) => {
  'widget';
  const gold = '#FFD040';
  const ink = '#FFFAF0';
  const need = props.need ?? 20;
  const count = props.count ?? 0;
  const family = environment.widgetFamily;
  const lock = family === 'accessoryRectangular';

  const picture = (uri: string | undefined, width: number, height: number) =>
    uri ? <Image uiImage={uri} modifiers={[resizable(), frame({ width, height })]} /> : null;
  const kind = (
    <Text
      modifiers={[
        font({ size: 12, weight: 'bold', design: 'rounded' }),
        foregroundStyle(gold),
        lineLimit(1),
      ]}>
      {props.kind ?? 'Deeds'}
    </Text>
  );
  const objective = (size: number, lines: number) => (
    <Text
      modifiers={[
        font({ size, weight: 'bold', design: 'rounded' }),
        foregroundStyle(ink),
        lineLimit(lines),
        minimumScaleFactor(0.75),
      ]}>
      {props.todo ?? 'Open Deeds to start'}
    </Text>
  );
  const bar = (
    <ProgressView
      value={Math.min(1, count / need)}
      modifiers={[progressViewStyle('linear'), tint(gold)]}
    />
  );
  // takes the full width, so text wraps as late as possible
  const fill = frame({ maxWidth: 1000, alignment: 'leading' });
  const root = [
    containerBackground(lock ? 'clear' : '#1F1850', 'widget'),
    widgetURL('deeds://path'),
  ];

  if (lock) {
    return (
      <HStack spacing={6} modifiers={root}>
        {picture(props.heroImage, 48, 54)}
        <VStack alignment="leading" spacing={1} modifiers={[fill]}>
          {kind}
          {objective(14, 2)}
        </VStack>
      </HStack>
    );
  }
  if (family === 'systemMedium') {
    return (
      <HStack spacing={14} modifiers={root}>
        {picture(props.heroImage, 96, 108)}
        <VStack alignment="leading" spacing={6}>
          {kind}
          {objective(19, 2)}
          {bar}
        </VStack>
      </HStack>
    );
  }
  return (
    <VStack alignment="leading" spacing={4} modifiers={[fill, ...root]}>
      {picture(props.heroImage, 56, 63)}
      {kind}
      {objective(15, 2)}
    </VStack>
  );
};

export default createWidget<Partial<CardProps>>('DeedsWidget', DeedsWidget, {});
