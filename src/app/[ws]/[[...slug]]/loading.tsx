"use client";

import { Gallery, Skeleton, Stack } from "@patternfly/react-core";

export default function Loading() {
  return (
    <div className="hcc-pg" role="status" aria-busy="true" aria-label="Loading page">
      <Stack hasGutter>
        <Skeleton fontSize="2xl" width="40%" />
        <Skeleton fontSize="sm" width="70%" />
        <Gallery hasGutter minWidths={{ default: "100%", md: "18rem" }}>
          {[0, 1, 2, 3].map((i) => <Skeleton key={i} height="7rem" />)}
        </Gallery>
        <Skeleton height="16rem" />
      </Stack>
    </div>
  );
}
