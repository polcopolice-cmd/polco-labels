import React from 'react';
import type {
  BoxLabelConfig,
  BoxLabelPage,
  BoxPageGeometry,
} from '../utils/boxLabels';
import { BoxLabelCard } from './BoxLabelCard';

interface BoxPageSheetProps {
  config: BoxLabelConfig;
  page: BoxLabelPage;
  geometry: BoxPageGeometry;
  forPrint?: boolean;
}

export const BoxPageSheet: React.FC<BoxPageSheetProps> = ({
  config,
  page,
  geometry,
  forPrint = false,
}) => {
  return (
    <div
      data-testid={forPrint ? `box-print-page-${page.pageNumber}` : `box-preview-page-${page.pageNumber}`}
      className={forPrint ? 'box-print-page' : undefined}
      style={{
        width: `${geometry.pageWidthMm}mm`,
        height: `${geometry.pageHeightMm}mm`,
        padding: `${geometry.marginMm}mm`,
        boxSizing: 'border-box',
        backgroundColor: '#FFFFFF',
        color: '#000000',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'flex-start',
        alignItems: 'stretch',
        gap: `${geometry.gapMm}mm`,
        overflow: 'hidden',
      }}
    >
      {page.items.map((item) => (
        <BoxLabelCard
          key={item.index}
          config={config}
          item={item}
          geometry={geometry}
        />
      ))}
    </div>
  );
};
