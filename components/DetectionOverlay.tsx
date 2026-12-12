import { useState } from 'react';
import { LayoutChangeEvent, StyleSheet, Text, View } from 'react-native';

import { wasteCatalog } from '@/data/wasteCatalog';
import type { WasteDetection } from '@/types';

type Props = {
  detections: WasteDetection[];
  imageWidth: number;
  imageHeight: number;
  resizeMode?: 'contain' | 'cover';
  showLabels?: boolean;
};

export function DetectionOverlay({
  detections,
  imageWidth,
  imageHeight,
  resizeMode = 'contain',
  showLabels = true,
}: Props) {
  const [layout, setLayout] = useState({ width: 0, height: 0 });

  const handleLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setLayout({ width, height });
  };

  const imageRatio = imageWidth > 0 && imageHeight > 0 ? imageWidth / imageHeight : 1;
  const containerRatio = layout.height > 0 ? layout.width / layout.height : 1;
  const scale =
    resizeMode === 'contain'
      ? containerRatio > imageRatio
        ? layout.height / imageHeight
        : layout.width / imageWidth
      : containerRatio > imageRatio
        ? layout.width / imageWidth
        : layout.height / imageHeight;
  const renderedWidth = imageWidth * scale;
  const renderedHeight = imageHeight * scale;
  const offsetX = (layout.width - renderedWidth) / 2;
  const offsetY = (layout.height - renderedHeight) / 2;

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill} onLayout={handleLayout}>
      {layout.width > 0 &&
        detections.map((detection, index) => {
          const profile = wasteCatalog[detection.wasteKey];
          const left = offsetX + detection.box.x * renderedWidth;
          const top = offsetY + detection.box.y * renderedHeight;
          const width = detection.box.width * renderedWidth;
          const height = detection.box.height * renderedHeight;
          return (
            <View
              key={`${detection.wasteKey}-${index}-${left}-${top}`}
              style={[
                styles.box,
                {
                  borderColor: profile.color,
                  left,
                  top,
                  width,
                  height,
                },
              ]}
            >
              {showLabels && (
                <View style={[styles.label, { backgroundColor: profile.color }]}>
                  <Text numberOfLines={1} style={styles.labelText}>
                    {profile.shortName} %{Math.round(detection.confidence * 100)}
                  </Text>
                </View>
              )}
            </View>
          );
        })}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    position: 'absolute',
    borderWidth: 2.5,
    borderRadius: 8,
  },
  label: {
    position: 'absolute',
    left: -2.5,
    top: -25,
    maxWidth: 150,
    minHeight: 24,
    justifyContent: 'center',
    borderRadius: 6,
    paddingHorizontal: 7,
  },
  labelText: {
    color: '#FFFFFF',
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '800',
  },
});
