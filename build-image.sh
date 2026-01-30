#!/usr/bin/env bash

export NAME="duenoted"
export CI_PROJECT_NAME="biggora/$NAME"
export CI_REGISTRY_IMAGE="gitea.hm.neutron.lv/$CI_PROJECT_NAME"
export VERSION=`node -e "console.log(require('./package.json').version)"`

# 2. build docker
echo "BUILD DOCKER IMAGE $NAME:$VERSION"
docker build -t $CI_PROJECT_NAME:$VERSION . --no-cache
docker tag $CI_PROJECT_NAME:$VERSION $CI_REGISTRY_IMAGE:$VERSION
docker push $CI_REGISTRY_IMAGE:$VERSION
docker tag $CI_PROJECT_NAME:$VERSION $CI_PROJECT_NAME:latest
docker tag $CI_PROJECT_NAME:latest $CI_REGISTRY_IMAGE:latest
docker push $CI_REGISTRY_IMAGE:latest
