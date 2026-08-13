import React from 'react';
import { createImage } from '@gluestack-ui/core/image/creator';
import { Platform, Image as RNImage } from 'react-native';
import { tva } from '@gluestack-ui/utils/nativewind-utils';
import type { VariantProps } from '@gluestack-ui/utils/nativewind-utils';

const imageStyle = tva({
  base: 'max-w-full',
  variants: {
    size: {
      '2xs': 'h-6 w-6',
      'xs': 'h-10 w-10',
      'sm': 'h-16 w-16',
      'md': 'h-20 w-20',
      'lg': 'h-24 w-24',
      'xl': 'h-32 w-32',
      '2xl': 'h-64 w-64',
      'full': 'h-full w-full',
      'none': '',
    },
  },
});

const SIZE_DIMENSIONS: Record<string, { width: number; height: number }> = {
  '2xs': { width: 24, height: 24 },
  'xs': { width: 40, height: 40 },
  'sm': { width: 64, height: 64 },
  'md': { width: 80, height: 80 },
  'lg': { width: 96, height: 96 },
  'xl': { width: 128, height: 128 },
  '2xl': { width: 256, height: 256 },
};

function resolveImageSource(source: any) {
  if (!source) return source;
  if (typeof source === 'object' && source !== null && 'default' in source) {
    return source.default;
  }
  return source;
}

const UIImage = createImage({ Root: RNImage });

type ImageProps = VariantProps<typeof imageStyle> &
  React.ComponentProps<typeof UIImage>;
const Image = React.forwardRef<
  React.ComponentRef<typeof UIImage>,
  ImageProps & { className?: string }
>(function Image({ size = 'md', className, style, source, ...props }, ref) {
  const resolvedSource = resolveImageSource(source);
  const nativeDimensions =
    Platform.OS !== 'web' && size && size !== 'none' && size !== 'full'
      ? SIZE_DIMENSIONS[size]
      : undefined;

  return (
    <UIImage
      className={imageStyle({ size, class: className })}
      source={resolvedSource}
      {...props}
      ref={ref}
      style={[
        Platform.OS === 'web'
          ? { height: 'revert-layer', width: 'revert-layer' }
          : nativeDimensions,
        style,
      ]}
    />
  );
});

Image.displayName = 'Image';
export { Image };
