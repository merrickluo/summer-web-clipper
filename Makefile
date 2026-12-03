.PHONY: all build build-chrome build-firefox dev dev-chrome dev-firefox release clean

all: build

build-chrome:
	pnpm run build:chrome

build-firefox:
	pnpm run build:firefox

dev-chrome:
	pnpm run build:chrome --watch

dev-firefox:
	pnpm run build:firefox --watch

package:
	pnpm run package

release:
ifeq ($(version),)
	$(error version is not set)
endif
	pnpm version $(version) -m "ci: release $(version)"
	git push --atomic origin v$(version) main

clean:
	pnpm run clean
