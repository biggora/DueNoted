export const isProd = () => {
  return process.env.NODE_ENV === 'production';
};

export const isDev = () => {
  return process.env.NODE_ENV === 'development';
};

export const isEdge = () => {
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-expect-error
  return process.env.NODE_ENV === 'edge';
};
