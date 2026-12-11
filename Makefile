XPI := altpan.xpi
ADDON_ID := altpan@terra.local
PROFILE_DIR ?= $(firstword $(wildcard $(HOME)/.config/mozilla/firefox/*.default-nightly $(HOME)/.mozilla/firefox/*.default-nightly))

JS_FILES := content.js background.js experiment/api.js experiment/AltPanActorParent.sys.mjs experiment/AltPanActorChild.sys.mjs popup/popup.js
JSON_FILES := manifest.json experiment/schema.json
SRC_FILES := manifest.json background.js content.js $(wildcard experiment/* popup/* icons/*)

.PHONY: all build check install uninstall clean

all: $(XPI)

build: $(XPI)

check:
	@for f in $(JS_FILES); do node --check "$$f"; done
	@python3 -c "import json; [json.load(open(f)) for f in '$(JSON_FILES)'.split()]; print('JSON OK')"

$(XPI): $(SRC_FILES)
	@rm -f $(XPI)
	zip -r $(XPI) manifest.json background.js content.js experiment/ popup/ icons/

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
	rm -f $(XPI)
