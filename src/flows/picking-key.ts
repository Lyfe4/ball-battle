// Play's picking key (ADR 0095), named here for the browser setup and the flows rather than imported
// from modes.ts: that module reads the build's switches (online-build.ts), which a flow stubs only
// later, as it opens the page (openAs). draft-play.test.ts pins it to modes.ts's constant.
export const PICKING_KEY = 'ballbattle.playPicking';
