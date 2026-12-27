import { VideoPlayer } from '@publikit/media';
import { MediaEnginesContext, type MediaEngines } from '@publikit/media/engines';
import { defineDemo, placeholderImage } from '../../kit';

const POSTER = placeholderImage(640, 360, 'External playback disabled', 215);

// A nested provider can turn off external services even when the app enables them.
const filesOnly: MediaEngines = {};

function FilesOnly() {
  return (
    <MediaEnginesContext value={filesOnly}>
      <div className="max-w-md">
        <VideoPlayer src="https://vimeo.com/123456" poster={POSTER} alt="External playback disabled" muted>
          <VideoPlayer.Controls />
        </VideoPlayer>
      </div>
    </MediaEnginesContext>
  );
}

export default defineDemo({
  entry: '@publikit/media/engines',
  title: 'Playback engines',
  description: 'The host enables individual Video.js engines. An empty map keeps native files playable and shows a poster for recognized services.',
  covers: ['MediaEnginesContext'],
  stories: [
    { name: 'Files only', description: 'The Vimeo URL stays local. No iframe or service request is created.', render: FilesOnly },
  ],
});
