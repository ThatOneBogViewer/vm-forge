@echo off
cd /d C:\Users\Tower\vm-forge
docker build -f Dockerfile.linux-build -t vm-forge-linux-build . > C:\Users\Tower\vm-forge\dist-builds\linux\build.log 2>&1
