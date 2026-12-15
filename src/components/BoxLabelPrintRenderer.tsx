import React from 'react';
import type {
  BoxLabelConfig,
  BoxLabelPage,
  BoxPageGeometry,
} from '../utils/boxLabels';
import { BoxPageSheet } from './BoxPageSheet';

interface BoxLabelPrintRendererProps {
  active: boolean;
  config: BoxLabelConfig;
  pages: BoxLabelPage[];
  geometry: BoxPageGeometry;
}

export const BoxLabelPrintRenderer: React.FC<BoxLabelPrintRendererProps> = ({
  active,
  config,
  pages,
  geometry,
}) => {
  if (!active || pages.length === 0) return null;

  const pageSizeKeyword =
    geometry.paperSize === 'Letter' ? 'letter' : 'A4';

  return (
    <>
      <style>{`
        @media print {
          @page {
            size: ${pageSizeKeyword} ${geometry.orientation};
            margin: 0;
          }
          html[data-print-mode="box"],
          html[data-print-mode="box"] body {
            width: ${geometry.pageWidthMm}mm !important;
            height: auto !important;
            margin: 0 !important;
            padding: 0 !important;
            background: #FFFFFF !important;
          }
        }
      `}</style>
      <div className="box-print-root hidden" aria-hidden="true">
        {pages.map((page) => (
          <BoxPageSheet
            key={page.pageNumber}
            config={config}
            page={page}
            geometry={geometry}
            forPrint
          />
        ))}
      </div>
    </>
  );
};
