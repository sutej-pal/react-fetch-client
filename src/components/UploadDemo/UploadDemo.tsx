import { FeatureCard } from '../Common';
import { UploadExplanation } from './UploadExplanation';
import { UploadUsage } from './UploadUsage';
import { useFileUpload } from './useFileUpload';

const UploadDemo = () => {
  const upload = useFileUpload();

  return (
    <FeatureCard
      title="File upload"
      description={
        <>
          Multipart upload with progress, cancellation, and batch queue.
        </>
      }
    >
      <div className="flex flex-col gap-8">
        <section aria-labelledby="upload-explanation-heading">
          <h3
            id="upload-explanation-heading"
            className="m-0 mb-3 text-xs font-bold uppercase tracking-wide text-muted"
          >
            Explanation
          </h3>
          <UploadExplanation />
        </section>

        <section aria-labelledby="upload-usage-heading" className='hidden'>
          <UploadUsage upload={upload} />
        </section>
      </div>
    </FeatureCard>
  );
};

export default UploadDemo;
