import { HStack, Image, ProgressView, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import {
  activityBackgroundTint,
  clipShape,
  font,
  foregroundStyle,
  frame,
  lineLimit,
  minimumScaleFactor,
  padding,
  progressViewStyle,
  resizable,
  tint,
} from '@expo/ui/swift-ui/modifiers';
import { createLiveActivity, type LiveActivityEnvironment } from 'expo-widgets';

import type { CardProps } from './types';

/**
 * The lock screen card and the Dynamic Island. Runs in its own runtime inside the widget
 * extension, so everything it uses has to be declared inside the function.
 */
const DeedsActivity = (props: CardProps, environment: LiveActivityEnvironment) => {
  'widget';
  const gold = '#FFD040';
  const ink = '#FFFAF0';
  const soft = environment.isLuminanceReduced ? '#FFFAF0' : '#CFC6F0';
  const part = Math.min(1, props.count / props.need);
  const tally = `${props.count}/${props.need}`;

  const face = (size: number) => (
    <Image
      uiImage={props.faceImage}
      modifiers={[
        resizable(),
        frame({ width: size, height: size }),
        clipShape('roundedRectangle', size / 4),
      ]}
    />
  );
  const bar = (
    <ProgressView value={part} modifiers={[progressViewStyle('linear'), tint(gold)]} />
  );
  const objective = (size: number) => (
    <Text
      modifiers={[
        font({ size, weight: 'bold', design: 'rounded' }),
        foregroundStyle(ink),
        lineLimit(2),
        minimumScaleFactor(0.8),
      ]}>
      {props.todo}
    </Text>
  );

  return {
    banner: (
      <HStack
        spacing={14}
        modifiers={[padding({ horizontal: 16, vertical: 12 }), activityBackgroundTint('#1F1850')]}>
        <Image
          uiImage={props.heroImage}
          modifiers={[resizable(), frame({ width: 80, height: 90 })]}
        />
        <VStack alignment="leading" spacing={5}>
          <HStack>
            <Text
              modifiers={[
                font({ size: 13, weight: 'bold', design: 'rounded' }),
                foregroundStyle(gold),
              ]}>
              {props.kind}
            </Text>
            <Spacer />
            <Text
              modifiers={[
                font({ size: 13, weight: 'bold', design: 'rounded' }),
                foregroundStyle(gold),
              ]}>
              {tally}
            </Text>
          </HStack>
          {objective(19)}
          {bar}
          <Text
            modifiers={[
              font({ size: 13, weight: 'medium', design: 'rounded' }),
              foregroundStyle(soft),
              lineLimit(1),
            ]}>
            {props.goal}
          </Text>
        </VStack>
      </HStack>
    ),
    bannerSmall: (
      <HStack spacing={8} modifiers={[padding({ all: 8 }), activityBackgroundTint('#1F1850')]}>
        {face(32)}
        {objective(14)}
      </HStack>
    ),
    compactLeading: face(24),
    compactTrailing: (
      <Text
        modifiers={[
          font({ size: 14, weight: 'bold', design: 'rounded' }),
          foregroundStyle(gold),
        ]}>
        {tally}
      </Text>
    ),
    minimal: face(22),
    expandedLeading: face(48),
    expandedTrailing: (
      <Text
        modifiers={[
          font({ size: 17, weight: 'bold', design: 'rounded' }),
          foregroundStyle(gold),
          padding({ top: 12, trailing: 4 }),
        ]}>
        {tally}
      </Text>
    ),
    expandedCenter: (
      <Text
        modifiers={[
          font({ size: 14, weight: 'bold', design: 'rounded' }),
          foregroundStyle(gold),
          padding({ top: 12 }),
        ]}>
        {props.kind}
      </Text>
    ),
    expandedBottom: (
      <VStack alignment="leading" spacing={8} modifiers={[padding({ horizontal: 6, bottom: 6 })]}>
        {objective(19)}
        {bar}
      </VStack>
    ),
  };
};

export default createLiveActivity<CardProps>('DeedsActivity', DeedsActivity);
