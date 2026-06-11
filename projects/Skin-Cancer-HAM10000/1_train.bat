rem 1_train.bat

..\..\.venv\Scripts\python.exe ../../EfficientNetV2ModelTrainer.py ^
  --model_dir=./models ^
  --eval_dir=./eval ^
  --model_name=efficientnetv2-b0  ^
  --data_generator_config=./data_generator.config ^
  --ckpt_dir="" ^
  --optimizer=rmsprop ^
  --image_size=128 ^
  --eval_image_size=128 ^
  --data_dir=./Resampled_HAM10000/Training ^
  --data_augmentation=True ^
  --valid_data_augmentation=True ^
  --fine_tuning=True ^
  --monitor=val_loss ^
  --learning_rate=0.0001 ^
  --trainable_layers_ratio=0.4 ^
  --dropout_rate=0.5 ^
  --num_epochs=2 ^
  --batch_size=4 ^
  --patience=15 ^
  --debug=True  


