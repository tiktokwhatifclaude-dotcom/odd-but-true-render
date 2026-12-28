import React from "react";
import { Composition } from "remotion";
import { CowShort, COW_FRAMES } from "./videos/cow/Cow";
import { MimeShort, MIME_FRAMES } from "./videos/mime/Mime";
import { SwissShort, SWISS_FRAMES } from "./videos/swiss/Swiss";
import { PlaneShort, PlaneSceneTest, PLANE_FRAMES, PLANE_TEST_FRAMES } from "./videos/plane/Plane";
import { LightShort, LIGHT_FRAMES } from "./videos/light/Light";
import { DeadShort, DEAD_FRAMES } from "./videos/dead/Dead";
import { CatShort, CAT_FRAMES } from "./videos/cat/Cat";
import { SueShort, SUE_FRAMES } from "./videos/sue/Sue";
import { LostShort, LOST_FRAMES } from "./videos/lost/Lost";
import { ClipShort, CLIP_FRAMES } from "./videos/clip/Clip";
import { BridgeShort, BRIDGE_FRAMES } from "./videos/bridge/Bridge";
import { LawnShort, LawnSceneTest, LAWN_FRAMES, LAWN_TEST_FRAMES } from "./videos/lawn/Lawn";
export const Root: React.FC = () => (
  <>
    <Composition id="CowShort" component={CowShort} durationInFrames={COW_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="MimeShort" component={MimeShort} durationInFrames={MIME_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="SwissShort" component={SwissShort} durationInFrames={SWISS_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="LawnShort" component={LawnShort} durationInFrames={LAWN_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="LawnScene" component={LawnSceneTest} durationInFrames={LAWN_TEST_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="BridgeShort" component={BridgeShort} durationInFrames={BRIDGE_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="ClipShort" component={ClipShort} durationInFrames={CLIP_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="LostShort" component={LostShort} durationInFrames={LOST_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="SueShort" component={SueShort} durationInFrames={SUE_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="CatShort" component={CatShort} durationInFrames={CAT_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="DeadShort" component={DeadShort} durationInFrames={DEAD_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="LightShort" component={LightShort} durationInFrames={LIGHT_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="PlaneShort" component={PlaneShort} durationInFrames={PLANE_FRAMES} fps={30} width={1080} height={1920} />
  </>
);
