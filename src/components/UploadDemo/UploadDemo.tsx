import { FeatureCard } from '../Common';
import { UploadExplanation } from './UploadExplanation';
import { UploadUsage } from './UploadUsage';
import { useFileUpload } from './useFileUpload';

const UploadDemo = () => {
  const upload = useFileUpload();
  const isDevEnvironment = import.meta.env.DEV;

  return (
    <FeatureCard
      title="File upload"
      description={<>Multipart upload with progress, cancellation, and batch queue.</>}
    >
      <div className="flex flex-col gap-8">
        <UploadExplanation />

        {isDevEnvironment && <UploadUsage upload={upload} />}
      </div>
    </FeatureCard>
  );
};

export default UploadDemo;
