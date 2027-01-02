import { Button, Text } from '@react-email/components';
import React from 'react';
import BaseLayout from '../components/BaseLayout';

interface PostFailedProps {
  caption: string;
  problem: string;
  link: string;
}

export default function PostFailed({ caption, problem, link }: PostFailedProps) {
  return (
    <BaseLayout previewText={problem} heading="A post did not go out">
      <Text className="text-gray-700 text-sm leading-6">{problem}</Text>
      {caption && (
        <Text className="text-gray-500 text-sm leading-6 border-l-4 border-gray-200 pl-4">{caption}</Text>
      )}
      <Button href={link} className="bg-[#002c58] text-white text-sm font-semibold rounded-lg px-5 py-3">
        Open the post
      </Button>
    </BaseLayout>
  );
}
