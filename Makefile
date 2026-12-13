XPI := altpan.xpi
ADDON_ID := altpan@terra.local
PROFILE_DIR ?= $(firstword $(wildcard $(HOME)/.config/mozilla/firefox/*.default-nightly $(HOME)/.mozilla/firefox/*.default-nightly))

.PHONY: all build $(XPI) check install uninstall clean

all: $(XPI)

build: $(XPI)

check:
	bun run check
	bun test

$(XPI):
	bun run build
	@rm -f $(XPI)
	cd dist && zip -r ../$(XPI) .

install: $(XPI)
	@if [ -z "$(PROFILE_DIR)" ] || [ ! -d "$(PROFILE_DIR)" ]; then \
		echo "Error: Firefox profile not found. Pass PROFILE_DIR=/path/to/profile" >&2; \
		exit 1; \
	fi
	mkdir -p "$(PROFILE_DIR)/extensions"
	cp "$(XPI)" "$(PROFILE_DIR)/extensions/$(ADDON_ID).xpi"
	@echo "Installed to $(PROFILE_DIR)/extensions/$(ADDON_ID).xpi"

uninstall:
	@if [ -n "$(PROFILE_DIR)" ]; then \
		rm -f "$(PROFILE_DIR)/extensions/$(ADDON_ID).xpi"; \
		echo "Removed $(PROFILE_DIR)/extensions/$(ADDON_ID).xpi"; \
	fi

clean:
	rm -rf $(XPI) dist
